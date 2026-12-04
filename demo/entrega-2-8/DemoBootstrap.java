import com.fasterxml.jackson.databind.*;
import java.sql.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
public class DemoBootstrap {
 public static void main(String[] args)throws Exception {
  var d=new ObjectMapper().readTree(System.in);String url=d.get("dbUrl").asText();String dbName=d.get("dbName").asText();String dbUser=d.get("dbUser").asText();
  if(!url.startsWith("jdbc:postgresql://127.0.0.1:")||!url.endsWith("/"+dbName))throw new IllegalArgumentException("Banco não exclusivo da demonstração 2.8");
  try(var c=DriverManager.getConnection(url,dbUser,d.get("dbPassword").asText())){
   c.setAutoCommit(false);
   try(var s=c.createStatement();var r=s.executeQuery("SELECT count(*),max(version::int) FROM flyway_schema_history WHERE success")){r.next();if(r.getInt(1)!=23||r.getInt(2)!=23)throw new IllegalStateException("Migrações inesperadas: esperado V1–V23");}
   try(var s=c.createStatement();var r=s.executeQuery("SELECT count(*) FROM usuarios")){r.next();if(r.getInt(1)!=0)throw new IllegalStateException("Banco não vazio: preparação inicial recusada");}
   var encoder=new BCryptPasswordEncoder();
   for(String key:new String[]{"owner","manager"}){var p=d.get(key);try(var s=c.prepareStatement("INSERT INTO usuarios(id,nome,email,senha_hash) VALUES(?::uuid,?,?,?)")){s.setString(1,p.get("id").asText());s.setString(2,p.get("name").asText());s.setString(3,p.get("email").asText());s.setString(4,encoder.encode(p.get("password").asText()));s.executeUpdate();}}
   for(var u:d.get("units")){try(var s=c.prepareStatement("INSERT INTO estabelecimentos(id,nome) VALUES(?::uuid,?)")){s.setString(1,u.get("id").asText());s.setString(2,u.get("name").asText());s.executeUpdate();}try(var s=c.prepareStatement("INSERT INTO usuarios_estabelecimentos(usuario_id,estabelecimento_id,funcao_id) SELECT ?::uuid,?::uuid,id FROM funcoes WHERE codigo='PROPRIETARIO'")){s.setString(1,d.get("owner").get("id").asText());s.setString(2,u.get("id").asText());s.executeUpdate();}}
   try(var s=c.prepareStatement("INSERT INTO usuarios_estabelecimentos(id,usuario_id,estabelecimento_id,funcao_id) SELECT ?::uuid,?::uuid,?::uuid,id FROM funcoes WHERE codigo='GERENTE'")){s.setString(1,d.get("manager").get("link").asText());s.setString(2,d.get("manager").get("id").asText());s.setString(3,d.get("units").get(0).get("id").asText());s.executeUpdate();}
   c.commit();System.out.println("DEMO_BOOTSTRAP_OK: V1–V23; proprietário e gerente fictícios em banco exclusivo 2.8.");
  }
 }
}